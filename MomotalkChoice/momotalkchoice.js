
(function() {
    // specifies what to do after the user clicks on a sensei reply option
    function momotalk_option_click(group_num, option_num) {
        const container = document.getElementById("momotalk-sensei-option-group-" + group_num);
        if (container == null) {
        	return;
        }
        container.querySelectorAll('.momotalk-reply-option').forEach((option, num) => {
			const index = num + 1;
            // note that addClass and removeClass become nop if the corresponding jquery objects don't exist
            // highlight selected option
            if (index === option_num) {
                option.classList.add("momotalk-selected-option");
            } else {
                option.classList.remove("momotalk-selected-option");
            }
            // hide student text corresponding to the options that are not selected
            document.querySelectorAll(".momotalk-student-option-" + group_num + "-" + index).forEach(
            	(student_reply) => {
	            	if (index === option_num) {
	            		student_reply.classList.remove("momotalk-hidden-student-text");
	            	} else {
	            		student_reply.classList.add("momotalk-hidden-student-text");
	            	}
            	}
            );
        });
        
    }
    
    function momotalk_init() {
        document.querySelectorAll(".momotalk-reply-container").forEach((container) => {
        	// skip containers without an id
            const container_id = container.id;
            if (container_id == null) {
            	return;
            }
            // extract group number from the id
            const container_id_split = container_id.split("-");
            const group_num = container_id_split[container_id_split.length - 1];
            // register onclick function for each option
            container.querySelectorAll('.momotalk-reply-option').forEach((option, option_num) => {
                option.onclick = function() {
                    momotalk_option_click(group_num, option_num + 1);
                };
                // by default, the first reply option is selected
                if (option_num === 0) {
                	momotalk_option_click(group_num, option_num + 1);
                }
            });
        });
    }
    
    momotalk_init();
})();